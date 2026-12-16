class Solution {
    public String solve(int N) {
        String digits = String.valueOf(Math.abs((long) N));
        int sum = 0;
        for (char ch : digits.toCharArray()) sum += ch - '0';
        boolean byThree = sum % 3 == 0;
        char last = digits.charAt(digits.length() - 1);
        boolean byFive = last == '0' || last == '5';
        if (byThree && byFive) return "Both";
        if (byThree) return "Three";
        if (byFive) return "Five";
        return "None";
    }
}
