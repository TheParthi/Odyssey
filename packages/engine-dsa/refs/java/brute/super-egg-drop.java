class Solution {
    int drops(int e, int f) {
        if (f == 0) return 0;
        if (e == 1) return f;
        int best = f;
        for (int x = 1; x <= f; x++) best = Math.min(best, 1 + Math.max(drops(e - 1, x - 1), drops(e, f - x)));
        return best;
    }
    public int solve(int eggs, int floors) { return drops(eggs, floors); }
}
