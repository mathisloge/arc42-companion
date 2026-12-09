<a id="section-runtime-view"></a>
# Runtime View

The containers of the Shop, as the team drew them in C4-PlantUML:

```c4plantuml
Container(shop, "Shop")
Container(payment, "Payment")
Rel(shop, payment, "requests card payment")
```

```java
class NotADiagram {}
```
