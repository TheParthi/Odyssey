class Solution {
    public int solve(int n) {
        long total = 0;
        for (int x = 1; x <= n; x++) for (int rest = x; rest > 0; rest /= 10) if (rest % 10 == 1) total++;
        return (int) total;
    }
}
