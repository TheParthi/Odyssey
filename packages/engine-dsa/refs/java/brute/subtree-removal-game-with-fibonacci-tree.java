class Solution {
    int grundy(int m) {
        if (m == 1) return 0;
        if (m == 2) return 1;
        return (grundy(m - 2) + 1) ^ (grundy(m - 1) + 1);
    }
    public boolean solve(int n) { return grundy(n) != 0; }
}
