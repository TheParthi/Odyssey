class Solution {
    public String solve(String[] kinds) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < kinds.length; i++) {
            String tag = kinds[i];
            if (i > 0) sb.append('\n');
            if (tag.equals("Derived")) sb.append("Derived show() ran");
            else sb.append("Base show() ran");
        }
        return sb.toString();
    }
}
