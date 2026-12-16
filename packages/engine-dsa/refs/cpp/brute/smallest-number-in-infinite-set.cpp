class SmallestInfiniteSet {
    unordered_set<int> gone;

public:
    int popSmallest() {
        int x = 1;
        while (gone.count(x)) x++;
        gone.insert(x);
        return x;
    }

    void addBack(int num) { gone.erase(num); }
};

vector<int> solve(vector<Op>& ops) {
    SmallestInfiniteSet s;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "pop") out.push_back(s.popSmallest());
        else s.addBack(*o.a1);
    }
    return out;
}
