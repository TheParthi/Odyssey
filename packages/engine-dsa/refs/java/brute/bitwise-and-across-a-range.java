class Solution {
    public int solve(int left, int right) {
        int res = left;
        for (long x = (long) left + 1; x <= right; x++) {
            res = res & (int) x;
            if (res == 0) break;
        }
        return res;
    }
}
