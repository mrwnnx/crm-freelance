import { claudeClientKind, isAllowedClaudeRedirect } from './oauthConsent'

describe('claudeClientKind', () => {
  it('accepts the Claude apps callback', () => {
    expect(claudeClientKind('https://claude.ai/api/mcp/auth_callback')).toBe('claude_app')
    expect(claudeClientKind('https://claude.com/api/mcp/auth_callback')).toBe('claude_app')
  })

  it('accepts Claude Code loopback callbacks on any port', () => {
    expect(claudeClientKind('http://localhost:33418/callback')).toBe('claude_code')
    expect(claudeClientKind('http://127.0.0.1:5000/callback')).toBe('claude_code')
  })

  it.each([
    'https://evil.example/cb',
    'https://claude.ai.evil.example/api/mcp/auth_callback',
    'https://evil.example/api/mcp/auth_callback',
    'http://claude.ai/api/mcp/auth_callback',
    'https://claude.ai/api/mcp/other',
    'https://claude.ai:8443/api/mcp/auth_callback',
    'https://user:pw@claude.ai/api/mcp/auth_callback',
    'https://claude.ai/api/mcp/auth_callback#x',
    'http://localhost/callback',
    'http://localhost:3000/other',
    'https://localhost:3000/callback',
    'http://192.168.1.2:3000/callback',
    'http://localhost.evil.example:3000/callback',
    'pas une adresse',
    '',
  ])('refuses %s', (uri) => {
    expect(isAllowedClaudeRedirect(uri)).toBe(false)
  })
})
