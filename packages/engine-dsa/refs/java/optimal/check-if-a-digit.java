class Solution {
    public String solve(String ch) {
        int code = ch.charAt(0);
        if (code >= 48 && code <= 57) return "Digit";
        return "Not Digit";
    }
}
