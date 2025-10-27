# Firecrawl Node

A React Flow node component that takes a URL as input and outputs markdown content using the Firecrawl API.

## Features

- **URL Input**: Enter any website URL to crawl
- **Markdown Output**: Converts web content to clean markdown format
- **Download Support**: Download the generated markdown as a file
- **Loading States**: Visual feedback during crawling process
- **Error Handling**: Displays helpful error messages
- **React Flow Integration**: Works seamlessly with React Flow workflows

## Setup

1. **Get Firecrawl API Key**: Sign up at [firecrawl.dev](https://firecrawl.dev) to get your API key

2. **Configure Environment Variables**: Add to your `.env.local` file:
   ```
   FIRECRAWL_API_KEY=your_api_key_here
   ```

3. **Import and Use**: The node is already integrated in the main page example

## Usage

1. **Add Node**: The Firecrawl node appears automatically in the React Flow canvas
2. **Enter URL**: Click on the node and enter a website URL
3. **Crawl**: Click the globe icon to start crawling
4. **View Results**: The markdown content will appear in the output area
5. **Download**: Click the download button to save the markdown file

## Node Properties

- **Input Handle**: Connect other nodes to provide URL input
- **Output Handle**: Connect to other nodes to pass markdown content
- **URL Field**: Manual URL input with validation
- **Markdown Display**: Shows crawled content with download option

## API Integration

The node uses the `/api/firecrawl` endpoint which:
- Validates the input URL
- Calls the Firecrawl API with proper authentication
- Returns clean markdown content
- Handles errors gracefully

## Customization

You can customize the node by modifying:
- Styling in the component
- API parameters in the route handler
- Input validation rules
- Output formatting options

