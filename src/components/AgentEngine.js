import React, { useState } from 'react';
import './AgentEngine.css';

export function AgentEngine({ onExecuteAgent, isLoading }) {
  const [selectedAgent, setSelectedAgent] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');

  const agentTemplates = [
    {
      id: 'refactor',
      name: 'Code Refactoring',
      description: 'Refactor code for better structure and performance',
      icon: 'bx-cog',
      prompt: 'Refactor the following code to improve its structure, readability, and performance. Provide the refactored code with explanations of the changes made.'
    },
    {
      id: 'test',
      name: 'Write Tests',
      description: 'Generate comprehensive unit tests',
      icon: 'bx-test-tube',
      prompt: 'Write comprehensive unit tests for the following code. Include edge cases, error handling, and use appropriate testing frameworks.'
    },
    {
      id: 'document',
      name: 'Add Documentation',
      description: 'Add JSDoc comments and documentation',
      icon: 'bx-book',
      prompt: 'Add comprehensive JSDoc comments and documentation to the following code. Include parameter descriptions, return types, and usage examples.'
    },
    {
      id: 'optimize',
      name: 'Performance Optimization',
      description: 'Optimize code for better performance',
      icon: 'bx-tachometer',
      prompt: 'Analyze and optimize the following code for better performance. Identify bottlenecks and provide optimized solutions with explanations.'
    },
    {
      id: 'debug',
      name: 'Debug & Fix Issues',
      description: 'Find and fix potential bugs',
      icon: 'bx-bug',
      prompt: 'Analyze the following code for potential bugs, security issues, and best practice violations. Provide fixes and explanations.'
    },
    {
      id: 'review',
      name: 'Code Review',
      description: 'Comprehensive code review and suggestions',
      icon: 'bx-search-alt',
      prompt: 'Perform a comprehensive code review of the following code. Provide feedback on code quality, best practices, and improvement suggestions.'
    }
  ];

  const handleAgentSelect = (agent) => {
    setSelectedAgent(agent.id);
    setCustomPrompt(agent.prompt);
  };

  const handleExecute = () => {
    if (selectedAgent && customPrompt.trim()) {
      onExecuteAgent(selectedAgent, customPrompt);
    }
  };

  const handleCustomPrompt = (prompt) => {
    setCustomPrompt(prompt);
    setSelectedAgent('custom');
  };

  return (
    <div className="agent-engine">
      <div className="agent-header">
        <h3><i className="bx bx-bot"></i> Agent Mode</h3>
        <p>Automated code analysis and transformation</p>
      </div>

      <div className="agent-templates">
        <h4>Quick Actions</h4>
        <div className="template-grid">
          {agentTemplates.map(agent => (
            <button
              key={agent.id}
              className={`template-card ${selectedAgent === agent.id ? 'selected' : ''}`}
              onClick={() => handleAgentSelect(agent)}
              disabled={isLoading}
            >
              <i className={`bx ${agent.icon} template-icon`}></i>
              <div className="template-info">
                <h5>{agent.name}</h5>
                <p>{agent.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="agent-prompt">
        <h4>Custom Prompt</h4>
        <textarea
          value={customPrompt}
          onChange={(e) => handleCustomPrompt(e.target.value)}
          placeholder="Enter a custom prompt for the AI agent..."
          className="prompt-textarea"
          rows={4}
          disabled={isLoading}
        />
      </div>

      <div className="agent-actions">
        <button
          className="btn btn-primary"
          onClick={handleExecute}
          disabled={!customPrompt.trim() || isLoading}
        >
          {isLoading ? (
            <>
              <i className="bx bx-loader-alt bx-spin"></i>
              Executing...
            </>
          ) : (
            <>
              <i className="bx bx-rocket"></i>
              Execute Agent
            </>
          )}
        </button>
      </div>

      <div className="agent-info">
        <h4>How it works</h4>
        <ul>
          <li>Select a template or write a custom prompt</li>
          <li>The agent analyzes your current file and codebase</li>
          <li>AI processes the request and provides results</li>
          <li>Review and apply the suggested changes</li>
        </ul>
      </div>
    </div>
  );
}
