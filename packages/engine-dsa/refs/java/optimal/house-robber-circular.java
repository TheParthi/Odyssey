class Solution {
    private long line(int[] money, int lo, int hi) {
        long prev2 = 0, prev1 = 0;
        for (int i = lo; i <= hi; i++) {
            long take = money[i] + prev2;
            prev2 = prev1;
            prev1 = Math.max(take, prev1);
        }
        return prev1;
    }

    public int solve(int[] money) {
        int n = money.length;
        if (n == 1) return money[0];
        return (int) Math.max(line(money, 0, n - 2), line(money, 1, n - 1));
    }
}
