int solve(vector<int>& stones) {
    vector<int> left(stones);
    while (left.size() > 1) {
        sort(left.begin(), left.end());
        int y = left.back(); left.pop_back();
        int x = left.back(); left.pop_back();
        if (y > x) left.push_back(y - x);
    }
    return left.size() == 1 ? left[0] : 0;
}
