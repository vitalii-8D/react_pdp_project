Analyze code complexity across the codebase:

Look for complex functions/methods.

Also look at functions/methods and calculate/evaluate:

1. CYCLOMATIC COMPLEXITY
   - Functions with complexity > 10
   - Nested if/else depth
   - Switch statement complexity
   - Recommend refactoring for high complexity

2. COGNITIVE COMPLEXITY
   - How hard is the code to understand?
   - Nested loops and conditions
   - Recursive calls
   - Mixed levels of abstraction

3. LINES OF CODE METRICS
   - Functions over 50 lines
   - Files over 300 lines
   - Classes over 500 lines
   - Identify candidates for splitting

4. COUPLING METRICS
   - Afferent coupling (dependencies on this module)
   - Efferent coupling (dependencies of this module)
   - Instability index
   - Identify tightly coupled modules

5. COHESION ANALYSIS
   - Are related functions grouped?
   - Single responsibility adherence
   - Module focus clarity

Provide specific refactoring recommendations for complex areas.
