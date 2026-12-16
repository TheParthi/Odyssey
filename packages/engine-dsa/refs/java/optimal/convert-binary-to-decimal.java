class Solution {
    public int solve(String s) {
        int value = 0;
        for (int i = 0; i < s.length(); i++) value = value * 2 + (s.charAt(i) - '0');
        return value;
    }
}
