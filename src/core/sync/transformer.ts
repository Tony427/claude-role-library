import type { ParsedPromptContent } from './sync-engine.js';

/**
 * Result of AI transformation
 */
export interface TransformResult {
  success: boolean;
  original: string;
  parsed: ParsedPromptContent | null;
  confidence: 'high' | 'medium' | 'low';
  suggestions: string[];
  error?: string;
}

/**
 * Prompt template for AI to transform content
 */
export const TRANSFORM_PROMPT_TEMPLATE = `You are an expert at analyzing AI prompts and converting them to a structured format.

Analyze the following prompt content and extract structured information:

<original_content>
{{CONTENT}}
</original_content>

Please extract and return a JSON object with the following structure:
{
  "name": "A concise name for this role (2-5 words)",
  "description": "A one-sentence description of what this role does",
  "tags": ["tag1", "tag2", ...],  // 3-7 relevant tags
  "category": "Category name",  // e.g., "Development", "Writing", "Business", "Creative"
  "role": "The main role definition prompt",
  "context": "Additional context or background (if any)",
  "constraints": ["constraint1", "constraint2", ...],  // Rules the AI should follow
  "output_format": "Expected output format (if specified)"
}

Guidelines:
1. The "role" field should contain the core personality/expertise definition
2. Extract constraints from phrases like "always", "never", "must", "should"
3. Look for output format specifications like "respond in X format", "structure your answer as"
4. If the content is already well-structured, preserve its organization
5. If fields are not clearly present, use null for optional fields
6. Tags should be lowercase, single words or hyphenated phrases

Return ONLY the JSON object, no additional text.`;

/**
 * Analyze raw prompt content and suggest structured format
 * This provides a template for AI transformation without actually calling AI
 */
export function analyzePromptStructure(content: string): {
  hasRole: boolean;
  hasContext: boolean;
  hasConstraints: boolean;
  hasOutputFormat: boolean;
  hasExamples: boolean;
  suggestedTags: string[];
  suggestedCategory: string | null;
  complexity: 'simple' | 'moderate' | 'complex';
} {
  const lowerContent = content.toLowerCase();
  
  // Detect role definition patterns
  const rolePatterns = [
    /you are (a|an)/i,
    /act as (a|an)/i,
    /your role is/i,
    /as (a|an) .*(expert|specialist|assistant|advisor)/i,
  ];
  const hasRole = rolePatterns.some(p => p.test(content));
  
  // Detect context patterns
  const contextPatterns = [
    /context:/i,
    /background:/i,
    /given (that|the following)/i,
    /when (you|the user)/i,
  ];
  const hasContext = contextPatterns.some(p => p.test(content));
  
  // Detect constraint patterns
  const constraintPatterns = [
    /\b(always|never|must|should|do not|don't|avoid)\b/i,
    /\brule(s)?:/i,
    /\bconstraint(s)?:/i,
    /\bguideline(s)?:/i,
  ];
  const hasConstraints = constraintPatterns.some(p => p.test(content));
  
  // Detect output format patterns
  const outputPatterns = [
    /output format/i,
    /respond (in|with|using)/i,
    /format (your|the) (response|answer|output)/i,
    /structure (your|the) (response|answer)/i,
    /\b(json|markdown|bullet|numbered|table)\b/i,
  ];
  const hasOutputFormat = outputPatterns.some(p => p.test(content));
  
  // Detect examples
  const examplePatterns = [
    /example(s)?:/i,
    /for (example|instance)/i,
    /e\.g\./i,
    /such as/i,
    /here('s| is) (a|an) example/i,
  ];
  const hasExamples = examplePatterns.some(p => p.test(content));
  
  // Suggest tags based on content
  const suggestedTags: string[] = [];
  const tagPatterns: [RegExp, string][] = [
    [/\b(code|coding|programming|developer|software)\b/i, 'development'],
    [/\b(python|javascript|typescript|java|rust|go)\b/i, 'coding'],
    [/\b(review|reviewer|audit)\b/i, 'review'],
    [/\b(write|writing|writer|author|content)\b/i, 'writing'],
    [/\b(market|marketing|seo|ads|advertising)\b/i, 'marketing'],
    [/\b(business|strategy|consulting|advisor)\b/i, 'business'],
    [/\b(teach|tutor|education|learn|explain)\b/i, 'education'],
    [/\b(creative|story|fiction|art|design)\b/i, 'creative'],
    [/\b(data|analysis|analyst|analytics)\b/i, 'data-analysis'],
    [/\b(security|secure|vulnerability|pentest)\b/i, 'security'],
    [/\b(api|backend|frontend|fullstack)\b/i, 'web-development'],
    [/\b(debug|debugging|troubleshoot|fix)\b/i, 'debugging'],
    [/\b(test|testing|qa|quality)\b/i, 'testing'],
    [/\b(document|documentation|docs)\b/i, 'documentation'],
    [/\b(translate|translation|language)\b/i, 'translation'],
    [/\b(legal|law|lawyer|contract)\b/i, 'legal'],
    [/\b(finance|financial|investment|trading)\b/i, 'finance'],
    [/\b(health|medical|doctor|clinical)\b/i, 'healthcare'],
    [/\b(research|researcher|academic|paper)\b/i, 'research'],
  ];
  
  for (const [pattern, tag] of tagPatterns) {
    if (pattern.test(content) && !suggestedTags.includes(tag)) {
      suggestedTags.push(tag);
    }
  }
  
  // Limit to 7 tags
  const finalTags = suggestedTags.slice(0, 7);
  
  // Suggest category based on tags
  let suggestedCategory: string | null = null;
  if (finalTags.includes('development') || finalTags.includes('coding') || finalTags.includes('web-development')) {
    suggestedCategory = 'Development';
  } else if (finalTags.includes('writing') || finalTags.includes('documentation')) {
    suggestedCategory = 'Writing';
  } else if (finalTags.includes('business') || finalTags.includes('marketing')) {
    suggestedCategory = 'Business';
  } else if (finalTags.includes('creative')) {
    suggestedCategory = 'Creative';
  } else if (finalTags.includes('education')) {
    suggestedCategory = 'Education';
  } else if (finalTags.includes('research') || finalTags.includes('data-analysis')) {
    suggestedCategory = 'Research';
  }
  
  // Determine complexity
  const lines = content.split('\n').filter(l => l.trim()).length;
  const wordCount = content.split(/\s+/).length;
  
  let complexity: 'simple' | 'moderate' | 'complex' = 'simple';
  if (wordCount > 500 || lines > 30) {
    complexity = 'complex';
  } else if (wordCount > 150 || lines > 10) {
    complexity = 'moderate';
  }
  
  return {
    hasRole,
    hasContext,
    hasConstraints,
    hasOutputFormat,
    hasExamples,
    suggestedTags: finalTags,
    suggestedCategory,
    complexity,
  };
}

/**
 * Generate transformation prompt for AI
 */
export function generateTransformPrompt(content: string): string {
  return TRANSFORM_PROMPT_TEMPLATE.replace('{{CONTENT}}', content);
}

/**
 * Parse AI response to extract structured prompt
 */
export function parseAIResponse(response: string): ParsedPromptContent | null {
  try {
    // Try to extract JSON from response
    let jsonStr = response.trim();
    
    // Handle markdown code blocks
    const codeBlockMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
      jsonStr = codeBlockMatch[1].trim();
    }
    
    const parsed = JSON.parse(jsonStr);
    
    // Validate required fields
    if (!parsed.role || typeof parsed.role !== 'string') {
      return null;
    }
    
    return {
      name: parsed.name || undefined,
      description: parsed.description || undefined,
      tags: Array.isArray(parsed.tags) ? parsed.tags : undefined,
      category: parsed.category || undefined,
      role: parsed.role,
      context: parsed.context || undefined,
      constraints: Array.isArray(parsed.constraints) ? parsed.constraints : undefined,
      output_format: parsed.output_format || undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Smart content parser that tries multiple strategies
 */
export function smartParseContent(content: string): TransformResult {
  const analysis = analyzePromptStructure(content);
  const suggestions: string[] = [];
  
  // Try to extract structured information heuristically
  let parsed: ParsedPromptContent | null = null;
  let confidence: 'high' | 'medium' | 'low' = 'low';
  
  try {
    // Strategy 1: YAML-like content
    if (content.trim().startsWith('name:') || 
        content.trim().startsWith('role:') ||
        content.trim().startsWith('schema_version:')) {
      // Let the YAML parser handle it
      parsed = null;
      suggestions.push('Content appears to be YAML - use YAML parser');
      return { success: false, original: content, parsed, confidence: 'high', suggestions };
    }
    
    // Strategy 2: Extract from markdown structure
    const lines = content.split('\n');
    let name: string | undefined;
    let description: string | undefined;
    let role = '';
    const constraints: string[] = [];
    let context: string | undefined;
    let outputFormat: string | undefined;
    
    let currentSection = 'role';
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      
      // Extract title from heading
      if (trimmed.startsWith('# ') && !name) {
        name = trimmed.slice(2).trim();
        continue;
      }
      
      // Detect section headers
      if (trimmed.startsWith('## ')) {
        const header = trimmed.slice(3).toLowerCase();
        if (header.includes('constraint') || header.includes('rule') || header.includes('guideline')) {
          currentSection = 'constraints';
        } else if (header.includes('context') || header.includes('background')) {
          currentSection = 'context';
        } else if (header.includes('output') || header.includes('format')) {
          currentSection = 'output';
        } else if (header.includes('example')) {
          currentSection = 'examples';
        }
        continue;
      }
      
      // Add content to appropriate section
      if (trimmed) {
        switch (currentSection) {
          case 'constraints':
            // Extract bullet points as constraints
            if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.match(/^\d+\./)) {
              constraints.push(trimmed.replace(/^[-*]\s*|\d+\.\s*/, ''));
            }
            break;
          case 'context':
            context = (context ? context + '\n' : '') + line;
            break;
          case 'output':
            outputFormat = (outputFormat ? outputFormat + '\n' : '') + line;
            break;
          case 'examples':
            // Skip examples for now
            break;
          default:
            role += line + '\n';
        }
      }
    }
    
    // Extract description from first paragraph of role
    if (role && !description) {
      const firstPara = role.split('\n\n')[0];
      if (firstPara.length < 200) {
        description = firstPara.trim();
      }
    }
    
    // Also extract inline constraints from role text
    const inlineConstraintPatterns = [
      /always ([^.]+)\./gi,
      /never ([^.]+)\./gi,
      /must ([^.]+)\./gi,
      /should ([^.]+)\./gi,
    ];
    
    for (const pattern of inlineConstraintPatterns) {
      let match;
      while ((match = pattern.exec(role)) !== null) {
        const constraint = match[0].trim();
        if (!constraints.includes(constraint) && constraints.length < 10) {
          constraints.push(constraint);
        }
      }
    }
    
    parsed = {
      name,
      description,
      tags: analysis.suggestedTags.length > 0 ? analysis.suggestedTags : undefined,
      category: analysis.suggestedCategory ?? undefined,
      role: role.trim(),
      context: context?.trim(),
      constraints: constraints.length > 0 ? constraints : undefined,
      output_format: outputFormat?.trim(),
    };
    
    // Determine confidence
    if (analysis.hasRole && (analysis.hasConstraints || analysis.hasContext)) {
      confidence = 'high';
    } else if (analysis.hasRole || parsed.role.length > 50) {
      confidence = 'medium';
    } else {
      confidence = 'low';
    }
    
    // Generate suggestions
    if (!analysis.hasRole) {
      suggestions.push('Consider adding a clear role definition (e.g., "You are a...")');
    }
    if (!analysis.hasConstraints) {
      suggestions.push('Consider adding constraints or guidelines');
    }
    if (!analysis.hasOutputFormat) {
      suggestions.push('Consider specifying an output format');
    }
    if (analysis.complexity === 'complex') {
      suggestions.push('This is a complex prompt - AI-assisted transformation recommended');
    }
    
    return {
      success: true,
      original: content,
      parsed,
      confidence,
      suggestions,
    };
  } catch (error) {
    return {
      success: false,
      original: content,
      parsed: null,
      confidence: 'low',
      suggestions: ['Failed to parse content - AI-assisted transformation recommended'],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Generate a diff-like view of changes
 */
export function generateTransformDiff(
  original: string,
  transformed: ParsedPromptContent
): string {
  const lines: string[] = [];
  
  lines.push('=== Transformation Preview ===\n');
  
  if (transformed.name) {
    lines.push(`📝 Name: ${transformed.name}`);
  }
  
  if (transformed.description) {
    lines.push(`📋 Description: ${transformed.description}`);
  }
  
  if (transformed.category) {
    lines.push(`📁 Category: ${transformed.category}`);
  }
  
  if (transformed.tags && transformed.tags.length > 0) {
    lines.push(`🏷️ Tags: ${transformed.tags.join(', ')}`);
  }
  
  lines.push('\n--- Role Definition ---');
  lines.push(transformed.role.slice(0, 500) + (transformed.role.length > 500 ? '...' : ''));
  
  if (transformed.context) {
    lines.push('\n--- Context ---');
    lines.push(transformed.context.slice(0, 300) + (transformed.context.length > 300 ? '...' : ''));
  }
  
  if (transformed.constraints && transformed.constraints.length > 0) {
    lines.push('\n--- Constraints ---');
    for (const c of transformed.constraints.slice(0, 5)) {
      lines.push(`• ${c}`);
    }
    if (transformed.constraints.length > 5) {
      lines.push(`  ... and ${transformed.constraints.length - 5} more`);
    }
  }
  
  if (transformed.output_format) {
    lines.push('\n--- Output Format ---');
    lines.push(transformed.output_format.slice(0, 200) + (transformed.output_format.length > 200 ? '...' : ''));
  }
  
  return lines.join('\n');
}
