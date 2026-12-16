class Solution {
    public int solve(int N) {
        int r = 0;
        while (N > 0) { r = r * 10 + N % 10; N /= 10; }
        return r;
    }
}
