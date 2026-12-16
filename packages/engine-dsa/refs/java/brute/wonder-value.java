class Solution {
    public int solve(String s) {
        long total = 0;
        for (int j = 0; j < s.length(); j++) {
            if (s.charAt(j) != 'o') continue;
            long left = 0;
            for (int i = 0; i + 1 < j; i++) if (s.charAt(i) == 'v' && s.charAt(i + 1) == 'v') left++;
            long right = 0;
            for (int i = j + 1; i + 1 < s.length(); i++) if (s.charAt(i) == 'v' && s.charAt(i + 1) == 'v') right++;
            total += left * right;
        }
        return (int) total;
    }
}
