class Solution {
    public int solve(String s) {
        int value = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == '1') {
                int power = 1;
                for (int k = 0; k < s.length() - 1 - i; k++) power *= 2;
                value += power;
            }
        }
        return value;
    }
}
