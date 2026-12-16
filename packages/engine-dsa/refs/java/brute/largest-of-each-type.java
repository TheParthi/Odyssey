import java.util.*;

class Solution {
    static Double largestNumber(List<Double> list) {
        Double best = null;
        for (Double x : list) if (best == null || x > best) best = x;
        return best;
    }
    static String longestWord(List<String> list) {
        String best = null;
        for (String x : list) if (best == null || x.length() > best.length()) best = x;
        return best;
    }
    @SuppressWarnings("unchecked")
    public Object solve(Object tokens) {
        List<Double> numbers = new ArrayList<>();
        List<String> words = new ArrayList<>();
        for (Object t : (List<Object>) tokens) {
            if (t instanceof Number) numbers.add(((Number) t).doubleValue());
            else if (t instanceof String) words.add((String) t);
        }
        Double n = largestNumber(numbers);
        String w = longestWord(words);
        return "largest number: " + (n == null ? "none" : String.valueOf((long) (double) n)) + "; longest word: " + (w == null ? "none" : w);
    }
}
