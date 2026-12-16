class Solution {
    public int solve(int a, int b) {
        int count = 0;
        for (long x = a; x <= b; x++) {
            String s = Long.toString(x);
            boolean good = true;
            for (int k = 1; k < s.length(); k++) {
                if (s.charAt(k) == s.charAt(k - 1)) {
                    good = false;
                    break;
                }
            }
            if (good) count++;
        }
        return count;
    }
}
