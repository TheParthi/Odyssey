import java.util.*;

class Solution {
    public String solve(String stdin) {
        List<String> tokens = new ArrayList<>();
        String current = "";
        for (int i = 0; i < stdin.length(); i++) {
            char ch = stdin.charAt(i);
            if (ch == ' ' || ch == '\n') {
                if (!current.isEmpty()) {
                    tokens.add(current);
                    current = "";
                }
            } else {
                current = current + ch;
            }
        }
        if (!current.isEmpty()) tokens.add(current);
        String name = tokens.get(0);
        long age = 0;
        for (char d : tokens.get(1).toCharArray()) age = age * 10 + (d - 48);
        String printed = name + "\n" + age;
        return printed;
    }
}
