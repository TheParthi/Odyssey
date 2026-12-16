class Solution {
    public int solve(int n) {
        return ways(n);
    }

    private int ways(int rest) {
        if (rest == 0) return 1;
        int count = 0;
        for (int face = 1; face <= Math.min(6, rest); face++) {
            count = (count + ways(rest - face)) % 1000000007;
        }
        return count;
    }
}
