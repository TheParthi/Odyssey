class Solution {
    public int solve(int n) {
        int term = 1;
        for (int i = 2; i <= n; i++) term = i + term + 1;
        return term;
    }
}
