class Solution {
    public String solve(String ch) {
        String digits = "0123456789";
        for (int k = 0; k < digits.length(); k++)
            if (String.valueOf(digits.charAt(k)).equals(ch)) return "Digit";
        return "Not Digit";
    }
}
