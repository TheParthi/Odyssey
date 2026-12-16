class Solution {
    public int solve(int l, int r) {
        int sum = 0;
        for (int i = l; i <= r; i++) sum += i;
        return sum;
    }
}
