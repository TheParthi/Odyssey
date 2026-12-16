class Base {
    String show() { return "Base show() ran"; }
}

class Derived extends Base {
    @Override
    String show() { return "Derived show() ran"; }
}

class Solution {
    public String solve(String[] kinds) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < kinds.length; i++) {
            Base ref = kinds[i].equals("Derived") ? new Derived() : new Base();
            if (i > 0) sb.append('\n');
            sb.append(ref.show());
        }
        return sb.toString();
    }
}
