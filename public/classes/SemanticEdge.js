// -----------------------------------------------------------------------------
// SEMANTIC EDGE
// A minimal connection object linking two semantic nodes in the text case.
// -----------------------------------------------------------------------------
class SemanticEdge {
  constructor(a, b, type = "output-mesh") {
    this.a = a;
    this.b = b;
    // `type` changes both the spring behavior and the drawing style of the connection.
    this.type = type;
  }
}

window.SemanticEdge = SemanticEdge;
