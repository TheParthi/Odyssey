class Solution {
    public String solve(String[] lines) {
        String screen = "";
        for (int i = 0; i < lines.length; i++) {
            screen = screen + lines[i];
            screen = screen + "\n";
        }
        return screen;
    }
}
