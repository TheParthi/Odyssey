struct AbstractShape {
    virtual ~AbstractShape() {}
    virtual int area() const = 0;
};

struct RectArea : AbstractShape {
    int length, width;
    RectArea(int l, int w) : length(l), width(w) {}
    int area() const override { return length * width; }
};

int solve(int length, int width) {
    RectArea r(length, width);
    const AbstractShape& shape = r;
    return shape.area();
}
