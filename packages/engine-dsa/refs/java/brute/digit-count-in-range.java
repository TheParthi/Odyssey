class Solution {
    public int solve(int d, int low, int high) {
        long count = 0;
        for (int v = low; v <= high; v++) for (int x = v; x > 0; x /= 10) if (x % 10 == d) count++;
        return (int) count;
    }
}
