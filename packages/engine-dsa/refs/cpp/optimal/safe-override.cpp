struct ShapeBase {
    virtual ~ShapeBase() {}
    virtual int area() const { return 0; }
};

struct RectShape : ShapeBase {
    int length, width;
    RectShape(int l, int w) : length(l), width(w) {}
    int area() const override { return length * width; }
};

int solve(int length, int width) {
    RectShape r(length, width);
    const ShapeBase& shape = r;
    return shape.area();
}
