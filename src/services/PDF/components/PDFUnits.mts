export class PDFCoordinate {
  constructor(public x: number, public y: number) {
  }

  add(other: PDFCoordinate) {
    return new PDFCoordinate(this.x + other.x, this.y + other.y);
  }
}

export class PDFSize {
  constructor(public width: number, public height: number) {
  }
}
