class Solution {
    public String solve(String stdin) {
        String name = "";
        int i = 0;
        while (stdin.charAt(i) != '\n') {
            name = name + stdin.charAt(i);
            i++;
        }
        i++;
        long age = 0;
        while (i < stdin.length()) {
            age = age * 10 + (stdin.charAt(i) - 48);
            i++;
        }
        String printed = name + "\n" + age;
        return printed;
    }
}
