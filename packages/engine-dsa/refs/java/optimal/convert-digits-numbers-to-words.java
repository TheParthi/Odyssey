import java.util.*;

class Solution {
    public String solve(int num) {
        String[] small = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"};
        String[] tens = {"", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"};
        if (num == 0) return "zero";
        List<String> words = new ArrayList<>();
        int thousands = num / 1000, hundreds = (num / 100) % 10, lastTwo = num % 100;
        if (thousands > 0) { words.add(small[thousands]); words.add("thousand"); }
        if (hundreds > 0) { words.add(small[hundreds]); words.add("hundred"); }
        if (lastTwo >= 20) {
            words.add(tens[lastTwo / 10]);
            if (lastTwo % 10 > 0) words.add(small[lastTwo % 10]);
        } else if (lastTwo > 0) words.add(small[lastTwo]);
        return String.join(" ", words);
    }
}
