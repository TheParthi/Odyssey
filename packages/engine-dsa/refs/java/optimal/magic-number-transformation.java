class Solution {
    public int solve(int n) {
        String s = String.valueOf(n);
        int result = 0;
        for (int i = 0; i < s.length(); i++) {
            int d = s.charAt(i) - '0';
            if (9 - d < d && !(i == 0 && d == 9)) d = 9 - d;
            result = result * 10 + d;
        }
        return result;
    }
}
