class Solution {
    public boolean solve(String s) {
        int sum = 0;
        for (int i = 0; i < s.length(); i++) sum += s.charAt(i) - '0';
        return sum % 9 == 0;
    }
}
