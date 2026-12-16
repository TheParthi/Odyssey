class Solution {
    public boolean solve(int[] piles) {
        int x = 0;
        for (int p : piles) x ^= p;
        return x != 0;
    }
}
