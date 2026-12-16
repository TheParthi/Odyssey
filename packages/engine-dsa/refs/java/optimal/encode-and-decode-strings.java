import java.util.*;

class Solution {
    static String encode(String[] list) {
        StringBuilder sb = new StringBuilder();
        for (String item : list) sb.append(item.length()).append('#').append(item);
        return sb.toString();
    }

    static String[] decode(String text) {
        List<String> parts = new ArrayList<>();
        int i = 0;
        while (i < text.length()) {
            int j = i;
            while (text.charAt(j) != '#') j++;
            int len = Integer.parseInt(text.substring(i, j));
            parts.add(text.substring(j + 1, j + 1 + len));
            i = j + 1 + len;
        }
        return parts.toArray(new String[0]);
    }

    public String[] solve(String[] strs) {
        return decode(encode(strs));
    }
}
