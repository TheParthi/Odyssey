import java.util.*;

class Solution {
    public String solve(int num) {
        String[] ones = { "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
            "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen" };
        String[] tens = { "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety" };
        if (num == 0) return "zero";
        int rest = num, thousands = 0;
        while (rest >= 1000) { rest -= 1000; thousands++; }
        int hundreds = 0;
        while (rest >= 100) { rest -= 100; hundreds++; }
        int tensDigit = 0;
        while (rest >= 10) { rest -= 10; tensDigit++; }
        List<String> words = new ArrayList<>();
        if (thousands > 0) { words.add(ones[thousands]); words.add("thousand"); }
        if (hundreds > 0) { words.add(ones[hundreds]); words.add("hundred"); }
        if (tensDigit == 1) words.add(ones[10 + rest]);
        else if (tensDigit > 1) words.add(tens[tensDigit]);
        if (tensDigit != 1 && rest > 0) words.add(ones[rest]);
        return String.join(" ", words);
    }
}
