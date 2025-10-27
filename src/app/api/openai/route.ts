import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { prompt, model = 'gpt-4-turbo', strictJson = false } = await request.json()
    
    console.log('OpenAI API request params:', { model, strictJson })

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      )
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      )
    }

    // Determine system message based on strictJson option
    const systemMessage = strictJson
      ? 'You are a helpful assistant. When strict JSON mode is enabled, you must respond ONLY with valid JSON. The response must be a valid JSON object that can be parsed. Do not include any text before or after the JSON. Use double quotes for keys and strings. The JSON must be a valid object with curly braces.'
      : 'You are a helpful assistant that responds in markdown format. Always format your responses using proper markdown syntax with headers, lists, and formatting.'

    // Build completion config
    const completionConfig: any = {
      model,
      messages: [
        {
          role: 'system',
          content: systemMessage
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 1000,
      temperature: 0.7,
    }

    // Only add response_format if strictJson is enabled (all current models support it)
    if (strictJson) {
      completionConfig.response_format = { type: 'json_object' }
    }

    console.log('OpenAI API request config:', {
      model: completionConfig.model,
      hasResponseFormat: !!completionConfig.response_format,
      strictJson
    })

    const completion = await openai.chat.completions.create(completionConfig)

    const markdownContent = completion.choices[0]?.message?.content || ''
    console.log('markdownContent', markdownContent)

    if (!markdownContent) {
      return NextResponse.json(
        { error: 'No response generated' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      markdown: markdownContent,
      usage: completion.usage
    })

  } catch (error) {
    console.error('OpenAI API error:', error)
    
    // Extract detailed error information
    let errorMessage = 'Unknown error'
    let statusCode = 500
    
    if (error instanceof Error) {
      errorMessage = error.message
      
      // Check if it's an OpenAI API error
      if ('status' in error) {
        statusCode = (error as any).status
        
        // Handle specific OpenAI error codes
        if (statusCode === 429) {
          return NextResponse.json(
            { error: 'OpenAI API quota exceeded. Please check your plan and billing details.' },
            { status: 429 }
          )
        }
      }
      
      // Log the full error for debugging
      if ('response' in error) {
        console.error('OpenAI API error details:', (error as any).response)
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    )
  }
}