struct AbstractShapeB {
    virtual ~AbstractShapeB() {}
    virtual int area() const = 0;
    int report() const { return area(); }
};

struct RectAreaB : AbstractShapeB {
    int length, width;
    RectAreaB(int l, int w) : length(l), width(w) {}
    int area() const override {
        int squares = 0;
        for (int row = 0; row < width; row++)
            for (int col = 0; col < length; col++) squares++;
        return squares;
    }
};

int solve(int length, int width) {
    RectAreaB r(length, width);
    const AbstractShapeB& shape = r;
    return shape.report();
}
