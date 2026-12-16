class Solution {
    public int solve(String s) {
        int count = 0;
        for (int i = 0; i < s.length(); i++) {
            for (int j = i; j < s.length(); j++) {
                int lo = i, hi = j;
                while (lo < hi && s.charAt(lo) == s.charAt(hi)) {
                    lo++;
                    hi--;
                }
                if (lo >= hi) count++;
            }
        }
        return count;
    }
}
