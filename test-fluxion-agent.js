/**
 * Fluxion Agent System Test Script
 * 
 * This script tests the Fluxion agent system independently of VSCode
 * to verify the core functionality works before full integration.
 * 
 * Usage: node test-fluxion-agent.js
 */

const https = require('https');

// Configuration
const CONFIG = {
  apiKey: process.env.OPENROUTER_API_KEY || 'YOUR-API-KEY-HERE',
  model: 'anthropic/claude-3-haiku', // Fast model for testing
  baseUrl: 'https://openrouter.ai/api/v1'
};

// Mock tools for testing
const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the contents of a file',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Write content to a file',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path' },
          content: { type: 'string', description: 'File content' }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_files',
      description: 'List files in a directory',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Directory path' }
        },
        required: ['path']
      }
    }
  }
];

// Mock tool execution
function executeTool(toolName, args) {
  console.log(`\n🔧 Executing tool: ${toolName}`);
  console.log(`   Arguments:`, JSON.stringify(args, null, 2));
  
  switch (toolName) {
    case 'read_file':
      return `Content of ${args.path}:\n\nfunction hello() {\n  console.log("Hello World");\n}`;
    
    case 'write_file':
      return `Successfully wrote ${args.content.length} characters to ${args.path}`;
    
    case 'list_files':
      return JSON.stringify(['index.js', 'package.json', 'README.md']);
    
    default:
      return `Unknown tool: ${toolName}`;
  }
}

// Make API call
function callAPI(messages) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      model: CONFIG.model,
      messages: messages,
      tools: TOOLS,
      tool_choice: 'auto',
      temperature: 0.7,
      max_tokens: 2000
    });

    const options = {
      hostname: 'openrouter.ai',
      port: 443,
      path: '/api/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        'Authorization': `Bearer ${CONFIG.apiKey}`,
        'HTTP-Referer': 'https://fluxion.dev',
        'X-Title': 'Fluxion IDE Test'
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      
      res.on('data', (chunk) => {
        body += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          if (response.error) {
            reject(new Error(response.error.message || 'API Error'));
          } else {
            resolve(response);
          }
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// Run agentic workflow
async function runAgenticWorkflow(userMessage) {
  console.log('\n' + '='.repeat(80));
  console.log('🤖 FLUXION AGENT TEST');
  console.log('='.repeat(80));
  console.log(`\n📝 User Message: "${userMessage}"\n`);

  const messages = [
    {
      role: 'system',
      content: `You are Fluxion AI, a coding assistant with access to file operations.
      
Available tools:
- read_file: Read file contents
- write_file: Write to a file
- list_files: List files in a directory

Think step-by-step and use tools to accomplish tasks.`
    },
    {
      role: 'user',
      content: userMessage
    }
  ];

  let iteration = 0;
  const maxIterations = 5;

  while (iteration < maxIterations) {
    iteration++;
    console.log(`\n🔄 Iteration ${iteration}/${maxIterations}`);
    console.log('-'.repeat(80));

    try {
      // Call AI
      console.log('📡 Calling AI model...');
      const response = await callAPI(messages);
      const choice = response.choices[0];
      const message = choice.message;

      console.log(`✅ Received response (finish_reason: ${choice.finish_reason})`);

      // Check for tool calls
      if (message.tool_calls && message.tool_calls.length > 0) {
        console.log(`\n🛠️  AI wants to use ${message.tool_calls.length} tool(s):`);
        
        // Add assistant message
        messages.push({
          role: 'assistant',
          content: message.content || '',
          tool_calls: message.tool_calls
        });

        // Execute each tool
        for (const toolCall of message.tool_calls) {
          const toolName = toolCall.function.name;
          const toolArgs = JSON.parse(toolCall.function.arguments);
          
          // Execute tool
          const result = executeTool(toolName, toolArgs);
          
          // Add tool result to messages
          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            name: toolName,
            content: result
          });
          
          console.log(`   ✓ Result: ${result.substring(0, 100)}${result.length > 100 ? '...' : ''}`);
        }
      } else {
        // No tool calls, this is the final response
        console.log('\n💬 Final Response:');
        console.log('-'.repeat(80));
        console.log(message.content);
        console.log('-'.repeat(80));
        
        messages.push({
          role: 'assistant',
          content: message.content
        });
        
        break;
      }
    } catch (error) {
      console.error('\n❌ Error:', error.message);
      throw error;
    }
  }

  if (iteration >= maxIterations) {
    console.log('\n⚠️  Maximum iterations reached');
  }

  console.log('\n' + '='.repeat(80));
  console.log('✅ TEST COMPLETE');
  console.log('='.repeat(80) + '\n');
}

// Test cases
const TEST_CASES = [
  {
    name: 'Simple Read',
    message: 'Read the index.js file'
  },
  {
    name: 'List Files',
    message: 'List all files in the current directory'
  },
  {
    name: 'Multi-Step Task',
    message: 'Read index.js and then create a backup file called index.backup.js with the same content'
  }
];

// Main test runner
async function runTests() {
  console.log('\n🚀 Starting Fluxion Agent Tests\n');
  
  // Check API key
  if (CONFIG.apiKey === 'YOUR-API-KEY-HERE') {
    console.error('❌ Error: Please set your OpenRouter API key');
    console.log('\nOptions:');
    console.log('1. Set environment variable: OPENROUTER_API_KEY=sk-or-v1-...');
    console.log('2. Edit this file and replace YOUR-API-KEY-HERE with your key\n');
    process.exit(1);
  }

  console.log('Configuration:');
  console.log(`  API Key: ${CONFIG.apiKey.substring(0, 20)}...`);
  console.log(`  Model: ${CONFIG.model}`);
  console.log(`  Base URL: ${CONFIG.baseUrl}\n`);

  // Run test cases
  for (let i = 0; i < TEST_CASES.length; i++) {
    const testCase = TEST_CASES[i];
    console.log(`\n📋 Test ${i + 1}/${TEST_CASES.length}: ${testCase.name}`);
    
    try {
      await runAgenticWorkflow(testCase.message);
      console.log(`✅ Test "${testCase.name}" passed\n`);
    } catch (error) {
      console.error(`❌ Test "${testCase.name}" failed:`, error.message);
      break;
    }
    
    // Wait between tests
    if (i < TEST_CASES.length - 1) {
      console.log('⏳ Waiting 2 seconds before next test...\n');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  console.log('\n🎉 All tests completed!\n');
}

// Run if called directly
if (require.main === module) {
  runTests().catch(error => {
    console.error('\n💥 Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { runAgenticWorkflow, executeTool };
