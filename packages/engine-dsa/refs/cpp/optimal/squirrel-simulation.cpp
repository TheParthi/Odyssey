int solve(int height, int width, vector<int>& tree, vector<int>& squirrel, vector<vector<int>>& nuts) {
    long long total = 0, gain = LLONG_MIN;
    for (auto& nut : nuts) {
        long long toTree = abs(nut[0] - tree[0]) + abs(nut[1] - tree[1]);
        long long toSq = abs(nut[0] - squirrel[0]) + abs(nut[1] - squirrel[1]);
        total += 2 * toTree;
        gain = max(gain, toTree - toSq);
    }
    return (int)(total - gain);
}
