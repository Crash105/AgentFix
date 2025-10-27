import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      )
    }

    // Validate URL format
    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      )
    }

    // Check if Firecrawl API key is configured
    const apiKey = process.env.FIRECRAWL_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Firecrawl API key not configured' },
        { status: 500 }
      )
    }

    // Call Firecrawl API
    const firecrawlResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url,
        formats: ['markdown'],
        onlyMainContent: true,
      }),
    })

    if (!firecrawlResponse.ok) {
      const errorData = await firecrawlResponse.json().catch(() => ({}))
      return NextResponse.json(
        { error: errorData.error || 'Failed to scrape URL' },
        { status: firecrawlResponse.status }
      )
    }

    const result = await firecrawlResponse.json()
    
    // Extract markdown content
    const markdown = result.data?.markdown || ''

    if (!markdown) {
      return NextResponse.json(
        { error: 'No markdown content found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      markdown,
      metadata: {
        title: result.data?.metadata?.title,
        description: result.data?.metadata?.description,
        url: result.data?.metadata?.sourceURL,
      }
    })

  } catch (error) {
    console.error('Firecrawl API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
