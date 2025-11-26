import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { complaintId, title, description, category, location } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing required environment variables');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    console.log('Analyzing urgency for complaint:', complaintId);

    const systemPrompt = `You are an AI analyst for a government complaint management system. Analyze complaints and determine their urgency level.

Consider these factors:
- Public safety risks (electrical hazards, structural damage, traffic dangers) → Critical/High
- Health hazards (sewage, contaminated water, disease vectors) → High
- Impact scope (number of people affected, essential services) → Medium/High
- Time sensitivity (deteriorating conditions, legal deadlines) → Medium/High
- Infrastructure issues (potholes, broken lights, minor repairs) → Low/Medium

Urgency Levels:
- Critical (90-100): Immediate danger to life/safety, requires emergency response
- High (70-89): Serious health/safety concern, needs urgent attention within 24 hours
- Medium (40-69): Significant issue affecting quality of life, address within 1 week
- Low (0-39): Minor inconvenience, can be scheduled for routine maintenance`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { 
            role: 'user', 
            content: `Analyze this complaint:
Title: ${title}
Description: ${description}
Category: ${category}
Location: ${location}

Provide urgency analysis.`
          }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'analyze_urgency',
              description: 'Analyze complaint urgency and provide structured output',
              parameters: {
                type: 'object',
                properties: {
                  urgency_level: {
                    type: 'string',
                    enum: ['low', 'medium', 'high', 'critical'],
                    description: 'The urgency level of the complaint'
                  },
                  urgency_score: {
                    type: 'integer',
                    minimum: 0,
                    maximum: 100,
                    description: 'Numerical urgency score'
                  },
                  reasoning: {
                    type: 'string',
                    description: 'Detailed reasoning for the urgency assessment'
                  }
                },
                required: ['urgency_level', 'urgency_score', 'reasoning'],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'analyze_urgency' } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      throw new Error('Failed to analyze urgency');
    }

    const data = await response.json();
    console.log('AI response:', JSON.stringify(data, null, 2));

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      throw new Error('No tool call in AI response');
    }

    const analysis = JSON.parse(toolCall.function.arguments);
    console.log('Parsed analysis:', analysis);

    // Update the complaint with urgency data
    const { error: updateError } = await supabase
      .from('complaints')
      .update({
        urgency_level: analysis.urgency_level,
        urgency_score: analysis.urgency_score,
        urgency_reasoning: analysis.reasoning
      })
      .eq('id', complaintId);

    if (updateError) {
      console.error('Error updating complaint:', updateError);
      throw updateError;
    }

    console.log('Successfully updated complaint urgency');

    return new Response(
      JSON.stringify(analysis),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in analyze-urgency:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
