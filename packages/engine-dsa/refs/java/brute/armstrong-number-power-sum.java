class Solution {
    public boolean solve(int n) {
        String text = String.valueOf(n);
        int k = text.length();
        long sum = 0;
        for (int i = 0; i < k; i++) {
            long p = 1;
            for (int t = 0; t < k; t++) p = p * (text.charAt(i) - '0');
            sum = sum + p;
        }
        return sum == n;
    }
}
