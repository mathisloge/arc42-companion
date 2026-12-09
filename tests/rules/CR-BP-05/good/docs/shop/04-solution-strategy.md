<a id="section-solution-strategy"></a>
# Solution Strategy

Card payments run on the provider's hosted page; see [ADR-03](09-architecture-decisions.md#adr-03).

Cards are charged only on the provider's hosted page.

Orders are kept for ten years, because the tax office asks for them, and the shop exports them to the archive of the hosting partner every night.
