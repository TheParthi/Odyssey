class Solution {
    public int solve(String s) {
        int all = 0;
        for (int i = 1; i < s.length(); i++) if (s.charAt(i) == 'v' && s.charAt(i - 1) == 'v') all++;
        long seen = 0, total = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == 'o') total += seen * (all - seen);
            else if (i > 0 && s.charAt(i - 1) == 'v') seen++;
        }
        return (int) total;
    }
}
