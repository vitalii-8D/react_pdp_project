Evaluate this application and its adherence to SOLID principles:


Check each principle:

1. SINGLE RESPONSIBILITY (SRP)
   - Does each module have one reason to change?
   - Identify modules violating SRP
   - Example: UserController handling emails, payments, and auth

2. OPEN/CLOSED PRINCIPLE
   - Can we extend without modifying?
   - Are there hardcoded switch statements that should be polymorphic?
   - Check for if/else chains that could be strategy pattern

3. LISKOV SUBSTITUTION
   - Do derived classes properly extend base classes?
   - Any violations of expected behavior?

4. INTERFACE SEGREGATION
   - Are interfaces too large?
   - Do clients depend on methods they don't use?

5. DEPENDENCY INVERSION
   - Are we depending on abstractions or concretions?
   - Is there proper dependency injection?
   - Check for 'new' keyword usage vs injection

Rate SOLID compliance (1-10) with specific violations and fixes.
