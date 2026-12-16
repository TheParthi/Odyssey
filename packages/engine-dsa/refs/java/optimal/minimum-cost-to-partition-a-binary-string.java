class Solution {
    int[] pre;
    long cost1, cost2;

    long best(int lo, int len) {
        long ones = pre[lo + len] - pre[lo];
        if (ones == 0) return cost2;
        long own = (long) len * ones * cost1;
        if (len % 2 == 1) return own;
        int half = len / 2;
        return Math.min(own, best(lo, half) + best(lo + half, half));
    }

    public int solve(String s, int cost1, int cost2) {
        pre = new int[s.length() + 1];
        for (int i = 0; i < s.length(); i++) pre[i + 1] = pre[i] + (s.charAt(i) == '1' ? 1 : 0);
        this.cost1 = cost1;
        this.cost2 = cost2;
        return (int) best(0, s.length());
    }
}
