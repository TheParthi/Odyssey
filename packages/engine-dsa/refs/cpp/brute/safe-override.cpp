struct ShapeBaseB {
    virtual ~ShapeBaseB() {}
    virtual int area() const { return 0; }
};

struct RectShapeB : ShapeBaseB {
    int length, width;
    RectShapeB(int l, int w) : length(l), width(w) {}
    int area() const override {
        int total = 0;
        for (int k = 0; k < width; k++) total += length;
        return total;
    }
};

int solve(int length, int width) {
    ShapeBaseB plain;
    int fallback = plain.area();
    (void)fallback;
    RectShapeB r(length, width);
    const ShapeBaseB& shape = r;
    return shape.area();
}
