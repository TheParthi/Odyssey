class Solution {
    public int solve(int low, int high, int k) {
        int count = 0;
        for (int x = low; x <= high; x++) {
            if (x % k != 0) continue;
            int even = 0, odd = 0;
            for (int y = x; y > 0; y /= 10) { if (y % 2 == 0) even++; else odd++; }
            if (even == odd) count++;
        }
        return count;
    }
}
