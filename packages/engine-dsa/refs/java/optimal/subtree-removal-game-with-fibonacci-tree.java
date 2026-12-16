class Solution {
    public boolean solve(int n) {
        if (n == 1) return false;
        int prev = 0, cur = 1;
        for (int m = 3; m <= n; m++) { int nx = (prev + 1) ^ (cur + 1); prev = cur; cur = nx; }
        return cur != 0;
    }
}
